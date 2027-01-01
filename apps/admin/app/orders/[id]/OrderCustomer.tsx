import { whatsappLink, say } from "@shoppilot/shared";
import { Gift } from "lucide-react";
import Link from "next/link";
import { customerAddress, ordersText } from "../../customers/customerText";
import type { CustomerResponse } from "../../customers/types";
import { Panel } from "../../dashboard/Panel";
import { getStoredUser } from "../../lib/auth";
import { useData } from "../../lib/useData";
import { writingTo } from "../../lib/shopperWords";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { AskInAdvance } from "./AskInAdvance";
import { cameFrom, orderNumber, personOf } from "../steps";
import type { Order } from "../types";
import { orderWhatsappMessage } from "../whatsappMessage";

const line = "inline-flex min-h-11 max-w-full items-center break-all font-semibold text-zinc-200 underline underline-offset-4 hover:text-strong";

/** Who gets it and where, what the shop knows about them, and a ready message for WhatsApp. */
export function OrderCustomer({ order }: { order: Order }) {
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  // Packers work without the customer list, so they get no error either.
  const person = useData<CustomerResponse>(getStoredUser()?.staffTier === "staff" || !personOf(order) ? null : `/api/customers/email/${encodeURIComponent(personOf(order))}`).data?.customer;
  const message = store ? orderWhatsappMessage(order, { storeName: store.storeName || "our store", orderNumber: orderNumber(order), formatMoney, language: writingTo(store, order.shopperLanguage).language }) : "";
  const whatsapp = store ? whatsappLink(order.customerPhone, { currency: store.currency, text: message }) : "";

  return (
    <Panel title="Customer">
      <div className="space-y-4 p-4 text-sm leading-6 sm:p-5">
        <div>
          <p className="break-words text-base font-semibold text-strong">{order.customerName} {order.isGuest && !cameFrom(order) ? <span className="ml-2 text-sm font-normal text-zinc-400">without an account</span> : null}</p>
          <p className="flex flex-wrap gap-x-5">
            {order.customerPhone ? <a href={`tel:${order.customerPhone.replace(/[^\d+]/g, "")}`} className={line}>{order.customerPhone}</a> : null}
            {order.customerEmail ? <a href={`mailto:${order.customerEmail}`} className={line}>{order.customerEmail}</a> : null}
          </p>
          {person ? (
            <p className="text-zinc-400">
              {person.orders + person.cancelled === 1 ? "This is their first order." : <>With you so far: <Link href={customerAddress(person)} className="font-semibold text-emerald-400 underline-offset-4 hover:underline">{ordersText(person)}</Link></>}
            </p>
          ) : null}
          {person?.notes || person?.tags.length ? <p className="mt-2 whitespace-pre-line break-words rounded-2xl border border-zinc-800 bg-zinc-900 p-3 text-zinc-300">{[person.notes, person.tags.join(", ")].filter(Boolean).join("\n")}</p> : null}
        </div>
        {getStoredUser()?.staffTier === "viewer" ? null : <AskInAdvance key={order._id} order={order} />}
        {order.shippingAddress ? (
          <div>
            <p className="text-zinc-400">Deliver to</p>
            <p className="whitespace-pre-line break-words text-base text-zinc-100">{order.shippingAddress}</p>
          </div>
        ) : <p className="text-zinc-400">Taken along at the counter. There is nothing to send.</p>}
        {order.gift ? (
          <div className="rounded-2xl border border-violet-500/40 bg-violet-500/10 p-3 text-violet-100">
            <p className="flex items-center gap-2 font-semibold"><Gift aria-hidden="true" className="h-4 w-4 shrink-0" />{order.gift.isWrapped ? "This is a gift. Wrap it, please." : "This is a gift."}</p>
            {order.gift.message ? <p className="mt-2 whitespace-pre-line break-words"><span className="block opacity-80">Write on the card:</span>{order.gift.message}</p> : null}
            <p className="mt-2 opacity-80">{say("Leave the invoice out: the shopper was told that no prices are in the parcel.")}</p>
          </div>
        ) : null}
        {order.deliveryNote ? <p className="whitespace-pre-line break-words rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-100">{say("Note for the courier:")} {order.deliveryNote}</p> : null}
        {whatsapp ? (
          <div className="space-y-2 border-t border-zinc-800 pt-4">
            <a href={whatsapp} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-emerald-500/60 px-5 text-sm font-semibold text-emerald-300 transition hover:bg-emerald-500/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500">Write on WhatsApp</a>
            <details>
              <summary className="flex min-h-11 cursor-pointer items-center font-semibold text-zinc-400 hover:text-strong">See the message</summary>
              <p className="whitespace-pre-line break-words rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-zinc-300">{message}</p>
              <p className="mt-2 text-zinc-400">You can change it in WhatsApp. Nothing is sent until you press send there.</p>
            </details>
          </div>
        ) : store && order.customerPhone ? <p className="border-t border-zinc-800 pt-4 text-zinc-400">This phone number does not work with WhatsApp. It may be missing a digit or the country code.</p> : null}
      </div>
    </Panel>
  );
}
