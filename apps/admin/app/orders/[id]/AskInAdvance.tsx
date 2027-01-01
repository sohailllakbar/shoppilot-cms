import { whatsappLink, say } from "@shoppilot/shared";
import { useState } from "react";
import { Input } from "../../components/simpleForm";
import { apiFetch } from "../../lib/api";
import { writingTo } from "../../lib/shopperWords";
import { storefrontUrl } from "../../lib/storefront";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { cardMoney, moneyIn, orderNumber, toCollect } from "../steps";
import type { Order } from "../types";
import { advanceMessage } from "../whatsappMessage";

/** Only for the shop: parcels of this person came back before. It accuses nobody, and offers what helps. */
export function AskInAdvance({ order }: { order: Order }) {
  const { formatMoney } = useMoney();
  const store = useStoreSettings();
  // Enough to pay the courier both ways, in round figures.
  const [amount, setAmount] = useState(() => String(Math.min(Math.ceil(Math.max(order.deliveryFee * 2, order.totalAmount / 10) / 50) * 50, Math.floor(toCollect(order) / 2))));
  const [isOpen, setIsOpen] = useState(false);
  const count = order.cameBackBefore ?? 0;
  // Nothing to ask for when a gift card pays for everything.
  if (!count || !store || (!toCollect(order) && cardMoney(order))) return null;

  const asked = Number(amount) || 0;
  const isPart = asked > 0 && asked < toCollect(order);
  const { language, prefix } = writingTo(store, order.shopperLanguage);
  const text = isPart ? advanceMessage(order, { storeName: store.storeName || "our store", orderNumber: orderNumber(order), formatMoney, language, bankDetails: store.bankTransferDetails, link: storefrontUrl(`${prefix}/track-order?order=${orderNumber(order)}`) }, asked) : "";
  const link = text ? whatsappLink(order.customerPhone, { currency: store.currency, text }) : "";

  // The page of the order shows the same sum. The message works without it, so a failure stays quiet.
  const remember = () => void apiFetch(`/api/orders/${order._id}/ask-advance`, { method: "PATCH", body: JSON.stringify({ amount: asked }) }).catch(() => undefined);

  return (
    <div className="space-y-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-100">
      <p>{count === 1 ? say("A parcel") : say`${count} parcels`} of theirs came back before. Only you and your team see this.</p>
      {moneyIn(order) ? <p>{formatMoney(moneyIn(order))} is paid in advance.</p> : isOpen ? (
        <>
          <Input label="How much in advance?" numeric value={amount} onChange={setAmount} problem={isPart ? undefined : "Less than the whole sum, please."} hint={store.bankTransferDetails?.trim() ? undefined : "Your bank details are not in the store settings yet, so the message has none."} />
          {text ? <p className="whitespace-pre-line break-words rounded-xl bg-zinc-950/60 p-3 text-zinc-200">{text}</p> : null}
          {link ? <a href={link} onClick={remember} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-500 px-5 font-semibold text-zinc-950 transition hover:bg-emerald-400">Ask on WhatsApp</a> : null}
        </>
      ) : <button type="button" onClick={() => setIsOpen(true)} className="min-h-11 rounded-xl border border-amber-500/50 px-4 font-semibold transition hover:bg-amber-500/10">Ask for a part in advance</button>}
    </div>
  );
}
