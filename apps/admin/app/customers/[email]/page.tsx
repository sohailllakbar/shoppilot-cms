"use client";

import { whatsappLink } from "@shoppilot/shared";
import { useParams } from "next/navigation";
import { AdminLayout } from "../../components/AdminLayout";
import { AuthGuard } from "../../components/AuthGuard";
import { ListPage, ListState, PageHead } from "../../components/listParts";
import { ListRow, Nothing, Panel } from "../../dashboard/Panel";
import { getStoredUser } from "../../lib/auth";
import { useData } from "../../lib/useData";
import { writingTo } from "../../lib/shopperWords";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { orderNumber, stateName, statusTone, when } from "../../orders/steps";
import { itemLine } from "../../orders/whatsappMessage";
import { returnState, wishText } from "../../returns/returnText";
import { greeting, ordersText } from "../customerText";
import type { CustomerResponse } from "../types";
import { CustomerNotes } from "./CustomerNotes";

export default function CustomerPage() {
  return (
    <AuthGuard>
      <AdminLayout>
        <CustomerDetail />
      </AdminLayout>
    </AuthGuard>
  );
}

const contact = "inline-flex min-h-12 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition";

function CustomerDetail() {
  const email = decodeURIComponent(useParams<{ email: string }>().email);
  const tier = getStoredUser()?.staffTier ?? "owner";
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  const { data, error, mutate } = useData<CustomerResponse>(`/api/customers/email/${encodeURIComponent(email)}`);
  // While another person loads, the last one must not be shown under their address.
  const isAsked = data && (data.customer.key === email.toLowerCase() || (/^\d+$/.test(email) && data.customer.phone.replace(/\D/g, "").endsWith(email)));
  const answer = isAsked ? data : null;
  const customer = answer?.customer;
  const whatsapp = customer && store ? whatsappLink(customer.phone, { currency: store.currency, text: greeting(customer.name, store.storeName, writingTo(store).language) }) : "";
  const phone = customer?.phone.replace(/[^\d+]/g, "");

  return (
    <ListPage>
      <PageHead title={customer?.name ?? "Customer"} back={["All customers", "/customers"]}>
        {customer ? <>{ordersText(customer)}{customer.spent ? <> · <strong className="font-semibold text-strong">{formatMoney(customer.spent)}</strong></> : null}{customer.joinedAt ? ` · Account since ${when(customer.joinedAt).replace(/, \d\d:\d\d$/, "").toLowerCase()}` : ""}</> : null}
      </PageHead>

      <ListState error={error} problem="This customer could not load. Please try again." onRetry={() => void mutate()} isLoading={!answer} isEmpty={false} empty={null}>
        {answer && customer ? (
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,3fr)]">
            <div className="min-w-0 space-y-6">
              <div className="grid gap-2 sm:flex sm:flex-wrap">
                {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={`${contact} border-emerald-500/60 text-emerald-300 hover:bg-emerald-500/10`}>Write on WhatsApp</a> : null}
                {phone ? <a href={`tel:${phone}`} className={`${contact} border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900`}>Call {customer.phone}</a> : null}
                {customer.email ? <a href={`mailto:${customer.email}`} className={`${contact} break-all border-zinc-700 text-zinc-200 hover:border-zinc-500 hover:bg-zinc-900`}>{customer.email}</a> : null}
              </div>

              <Panel title="What they bought">
                {answer.orders.length ? (
                  <ul className="divide-y divide-zinc-800">
                    {answer.orders.map((order) => (
                      <ListRow
                        key={order._id}
                        href={`/orders/${order._id}`}
                        image={order.items[0]?.image ?? ""}
                        title={order.items.map(itemLine).join(", ")}
                        text={<>{when(order.createdAt)} · {orderNumber(order)}</>}
                        end={<>{formatMoney(order.totalAmount)}<span className={`mt-0.5 block font-medium leading-6 ${statusTone[order.status]}`}>{stateName(order)}</span></>}
                      />
                    ))}
                  </ul>
                ) : <Nothing>Nothing yet. They only have an account.</Nothing>}
              </Panel>

              {answer.returns.length ? (
                <Panel title="Sent back" link={["Returns", "/returns"]}>
                  <ul className="divide-y divide-zinc-800">{answer.returns.map((each) => <ListRow key={each._id} href={`/returns/${each._id}`} title={wishText(each.requestType)} text={`${when(each.createdAt)} · ${each.requestNumber}`} end={<span className={returnState(each).tone}>{returnState(each).text}</span>} />)}</ul>
                </Panel>
              ) : null}
              {answer.messages.length ? (
                <Panel title="Messages" link={["All messages", "/contact"]}>
                  <ul className="divide-y divide-zinc-800">{answer.messages.map((each) => <ListRow key={each._id} href={`/contact/${each._id}`} title={each.subject} text={<>{each.message}<span className="block text-zinc-500">{when(each.createdAt)}</span></>} end={null} />)}</ul>
                </Panel>
              ) : null}
              {answer.reviews.length ? (
                <Panel title="Reviews" link={["All reviews", "/reviews"]}>
                  <ul className="divide-y divide-zinc-800">{answer.reviews.map((each) => <ListRow key={each._id} title={each.title || `${each.rating} of 5 stars`} text={<>{each.comment}<span className="block text-zinc-500">{when(each.createdAt)}</span></>} end={`${each.rating} ★`} />)}</ul>
                </Panel>
              ) : null}
            </div>

            <div className="min-w-0 space-y-6">
              {tier === "owner" || tier === "manager" ? <CustomerNotes key={customer.email} customer={customer} onSaved={(next) => void mutate(next, { revalidate: false })} />
              : customer.notes || customer.tags.length ? <Panel title="Notes"><p className="whitespace-pre-line break-words p-4 text-sm leading-6 text-zinc-300 sm:p-5">{[customer.notes, customer.tags.join(", ")].filter(Boolean).join("\n\n")}</p></Panel> : null}
            </div>
          </div>
        ) : null}
      </ListState>
    </ListPage>
  );
}
