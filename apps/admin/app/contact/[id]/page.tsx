"use client";

import { whatsappLink } from "@shoppilot/shared";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AdminLayout } from "../../components/AdminLayout";
import { useAdminToast } from "../../components/AdminToast";
import { ask } from "../../components/AskWindow";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, ListState, PageHead, primaryButton } from "../../components/listParts";
import { Area, RowButton } from "../../components/simpleForm";
import { customerAddress, greeting, ordersText } from "../../customers/customerText";
import type { CustomerResponse } from "../../customers/types";
import { ListRow, Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { getStoredUser } from "../../lib/auth";
import { useData } from "../../lib/useData";
import { useLeaveWarning } from "../../lib/useLeaveWarning";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { when } from "../../orders/steps";
import type { ContactMessage, ContactMessageDetailResponse, ContactMessageStatus } from "../types";

export default function MessagePage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <MessageDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

const contact = "inline-flex min-h-12 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition";
const isAnswered = ({ status }: ContactMessage) => status === "replied" || status === "resolved" || status === "closed";

function MessageDetail() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const toast = useAdminToast();
  const store = useStoreSettings();
  const tier = getStoredUser()?.staffTier ?? "owner";
  const mayAnswer = tier !== "viewer";
  const mayDelete = tier === "owner" || tier === "manager";
  const [isBusy, setIsBusy] = useState(false);
  const { data, error, mutate } = useData<ContactMessageDetailResponse>(`/api/contact/messages/${id}`);
  const message = data?.message._id === id ? data.message : null;

  const send = async (path: string, change: object, done = "") => {
    setIsBusy(true);
    try {
      const { data: saved } = await apiFetch<ContactMessageDetailResponse>(`/api/contact/messages/${id}${path}`, { method: "PATCH", body: JSON.stringify(change) });
      if (saved) void mutate(saved, { revalidate: false });
      if (done) toast.success(done);
      return true;
    } catch (cause) {
      if (done) toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      return false;
    } finally {
      setIsBusy(false);
    }
  };

  // Opening it is reading it.
  const isNew = message !== null && !message.isRead && mayAnswer;
  useEffect(() => {
    if (isNew) void send("/read", { isRead: true });
  }, [id, isNew]);

  const setStatus = (status: ContactMessageStatus, done: string) => send("/status", { status }, done);

  const remove = async () => {
    if (!message || !(await ask({ title: "Delete this message?", text: `From ${message.name}. You cannot undo this.`, yes: "Delete", danger: true }))) return;
    setIsBusy(true);
    try {
      await apiFetch(`/api/contact/messages/${id}`, { method: "DELETE" });
      toast.success("The message was deleted.");
      router.replace("/contact");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The message could not be deleted. Please try again."));
      setIsBusy(false);
    }
  };

  const hello = message ? greeting(message.name, store?.storeName) : "";
  const whatsapp = message && store ? whatsappLink(message.phone, { currency: store.currency, text: `${hello}You wrote to us about “${message.subject}”. ` }) : "";
  const phone = message?.phone.replace(/[^\d+]/g, "");
  const order = message?.orderId && typeof message.orderId === "object" ? message.orderId : null;
  const product = message?.productId && typeof message.productId === "object" ? message.productId : null;

  return (
    <ListPage>
      <PageHead title={message?.subject ?? "Message"} back={["All messages", "/contact"]}>{message ? `${message.name} · ${when(message.createdAt)}` : null}</PageHead>

      <ListState error={error} problem="This message could not load. Please try again." onRetry={() => void mutate()} isLoading={!message} isEmpty={false} empty={null}>
        {message ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-6">
              <p className="whitespace-pre-wrap break-words rounded-3xl border border-zinc-800 bg-zinc-950 p-5 text-base leading-7 text-zinc-100 sm:p-6">{message.message}</p>

              {order || product ? (
                <Panel title="It is about">
                  <ul className="divide-y divide-zinc-800">
                    {order ? <ListRow href={`/orders/${order._id}`} title="Their order" text={order.createdAt ? when(order.createdAt) : ""} end="See it" /> : null}
                    {product ? <ListRow href={`/products/${product._id}`} image={product.images?.[0] ?? ""} title={product.name ?? "A product"} text="" end="See it" /> : null}
                  </ul>
                </Panel>
              ) : null}

              <section aria-label="Answer" className="space-y-4">
                <div className="grid gap-2 sm:flex sm:flex-wrap">
                  {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${contact} border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/10`}>Answer on WhatsApp</a> : null}
                  <a href={`mailto:${message.email}?subject=${encodeURIComponent(`Re: ${message.subject}`)}&body=${encodeURIComponent(`${hello.trim()}\n\n`)}`} className={`${contact} border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900`}>Answer by email</a>
                  {phone ? <a href={`tel:${phone}`} className={`${contact} border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900`}>Call {message.phone}</a> : null}
                </div>
                {mayAnswer ? (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                    {isAnswered(message) ? (
                      <>
                        <p className="text-base font-semibold text-emerald-300">✓ Answered</p>
                        <RowButton disabled={isBusy} onClick={() => void setStatus("read", "It is with the messages to answer again.")}>Not answered yet</RowButton>
                      </>
                    ) : message.status === "spam" ? (
                      <>
                        <p className="text-base font-semibold text-zinc-300">This is in your spam.</p>
                        <RowButton disabled={isBusy} onClick={() => void setStatus("read", "It is with the messages to answer again.")}>This is not spam</RowButton>
                      </>
                    ) : (
                      <>
                        <button type="button" disabled={isBusy} onClick={() => void setStatus("replied", "Answered. Well done!")} className={`${primaryButton} w-full disabled:opacity-60 sm:w-auto`}>I have answered</button>
                        <RowButton disabled={isBusy} onClick={() => void setStatus("spam", "Moved to spam.")}>This is spam</RowButton>
                      </>
                    )}
                  </div>
                ) : null}
              </section>
            </div>

            <div className="min-w-0 space-y-6">
              <Sender message={message} />
              {mayAnswer ? <Notes key={message._id} value={message.adminNotes} isBusy={isBusy} onSave={(adminNotes) => send("", { adminNotes }, "Saved.")} /> : null}
              {mayDelete ? <div className="flex justify-end"><RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete this message</RowButton></div> : null}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}

/** Who wrote, and what they bought before: that often says what the message is about. */
function Sender({ message }: { message: ContactMessage }) {
  const { formatMoney } = useMoney();
  // Somebody who never bought anything is not in the list of customers, and that is fine.
  const { data } = useData<CustomerResponse>(`/api/customers/email/${encodeURIComponent(message.email)}`);
  const customer = data?.customer.email === message.email.toLowerCase() ? data.customer : null;
  return (
    <Panel title="Who wrote">
      <div className="space-y-1 p-4 text-sm leading-6 text-zinc-300 sm:p-5">
        <p className="text-base font-semibold text-white">{message.name}</p>
        <p className="break-all">{message.email}</p>
        {message.phone ? <p>{message.phone}</p> : null}
      </div>
      {customer ? <ul className="border-t border-zinc-800"><ListRow href={customerAddress(customer.email)} title="Your customer" text={ordersText(customer)} end={customer.spent ? formatMoney(customer.spent) : "See more"} /></ul> : null}
    </Panel>
  );
}

function Notes({ value, isBusy, onSave }: { value: string; isBusy: boolean; onSave: (notes: string) => Promise<boolean> }) {
  const [notes, setNotes] = useState(value);
  const isChanged = notes.trim() !== value;
  useLeaveWarning(isChanged);
  return (
    <Panel title="Your notes" hint="Only you and your team see this.">
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void onSave(notes.trim());
        }}
        className="space-y-3 p-4 sm:p-5"
      >
        <Area label="Notes" placeholder="Called back on Monday. Wants size L." value={notes} onChange={setNotes} />
        <button type="submit" disabled={isBusy || !isChanged} className="min-h-11 w-full rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">Save</button>
      </form>
    </Panel>
  );
}
