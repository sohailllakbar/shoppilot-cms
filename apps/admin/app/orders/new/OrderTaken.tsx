"use client";

import { whatsappLink } from "@shoppilot/shared";
import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { ListPage, primaryButton } from "../../components/listParts";
import { writingTo } from "../../lib/shopperWords";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { storefrontUrl } from "../../lib/storefront";
import { orderNumber } from "../steps";
import type { Order } from "../types";
import { takenOrderMessage } from "../whatsappMessage";

const other = "inline-flex min-h-12 items-center justify-center rounded-xl border border-zinc-700 px-6 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900";

/** The order is in. What comes next is one tap away. */
export function OrderTaken({ order, onNext }: { order: Order; onNext: () => void }) {
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  const title = useRef<HTMLHeadingElement>(null);
  const number = orderNumber(order);
  const isDone = order.status === "delivered";
  const message = store ? takenOrderMessage(order, { storeName: store.storeName || "our store", orderNumber: number, formatMoney, language: writingTo(store).language, bankDetails: store.bankTransferDetails, link: storefrontUrl(`/track-order?order=${number}`) }) : "";
  const whatsapp = store && order.customerPhone ? whatsappLink(order.customerPhone, { currency: store.currency, text: message }) : "";

  useEffect(() => {
    window.scrollTo({ top: 0 });
    title.current?.focus();
  }, []);

  return (
    <ListPage isNarrow>
      <section className="rounded-3xl border border-emerald-500/40 bg-zinc-950 p-5 sm:p-8">
        <CheckCircle2 aria-hidden="true" className="h-12 w-12 text-emerald-400" />
        <h1 ref={title} tabIndex={-1} className="mt-4 text-3xl font-semibold tracking-tight text-strong outline-none">{isDone ? "Sold" : "The order is in"}</h1>
        <p className="mt-2 text-base leading-7 text-zinc-300">{number} · {order.customerName} · <strong className="font-semibold text-strong">{formatMoney(order.totalAmount)}</strong></p>
        <p className="text-base leading-7 text-zinc-400">{isDone ? "It is paid, and the pieces have left your stock." : `The pieces are kept for ${order.customerName.trim().split(/\s+/)[0]}. You find it under “To pack”.`}</p>
        <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
          {whatsapp && !isDone ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={primaryButton}>Send it on WhatsApp</a> : null}
          <button type="button" onClick={onNext} className={whatsapp && !isDone ? other : primaryButton}>{isDone ? "Next customer" : "One more order"}</button>
          <Link href={`/orders/${order._id}`} className={other}>Open the order</Link>
        </div>
        {whatsapp && !isDone ? (
          <details className="mt-4">
            <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-zinc-400 hover:text-strong">See the message</summary>
            <p className="whitespace-pre-line break-words rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-6 text-zinc-300">{message}</p>
            <p className="mt-2 text-sm leading-6 text-zinc-400">You can change it in WhatsApp. Nothing is sent until you press send there.</p>
          </details>
        ) : null}
      </section>
    </ListPage>
  );
}
