import { whatsappLink } from "@shoppilot/shared";
import { useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { primaryButton } from "../../components/listParts";
import { RowButton } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { writingTo } from "../../lib/shopperWords";
import { storefrontUrl } from "../../lib/storefront";
import { useMoney, useStoreSettings } from "../../lib/useMoney";
import { giftCardMessage } from "../cardText";
import type { GiftCard } from "../types";
import { useStoreDay } from "../useStoreDay";

/** The code, and the ways to hand it over. The link carries it behind a #, so it never reaches the log of a server. */
export function SendCard({ card }: { card: GiftCard & { code: string } }) {
  const toast = useAdminToast();
  const store = useStoreSettings();
  const day = useStoreDay();
  const { formatMoney } = useMoney();
  const [copied, setCopied] = useState("");
  const [isSending, setIsSending] = useState(false);
  const { language, prefix } = writingTo(store);
  const link = storefrontUrl(`${prefix}/gift-card#${card.code}`);
  const text = store ? giftCardMessage(card, { storeName: store.storeName || "our store", formatMoney, language, link, until: card.validUntil ? day(card.validUntil, language) : "" }) : "";
  // Without a number WhatsApp asks who should get it.
  const whatsapp = store ? whatsappLink(card.phone, { currency: store.currency, text }) || `https://wa.me/?text=${encodeURIComponent(text)}` : "";
  const copy = (what: string, value: string) => void navigator.clipboard.writeText(value).then(() => setCopied(what), () => toast.error("Your browser did not copy it. Please mark the code and copy it yourself."));

  const email = async () => {
    setIsSending(true);
    try {
      const { data } = await apiFetch<{ isEmailed: boolean }>(`/api/gift-cards/${card._id}/email`, { method: "POST", body: "{}" });
      if (data?.isEmailed) toast.success(`An email went to ${card.email}.`);
      else toast.error("The email could not be sent. Send it on WhatsApp instead.");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "The email could not be sent. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Panel title="Hand it over">
      <div className="space-y-5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-dashed border-zinc-600 p-4">
          <p className="select-all break-all font-mono text-lg font-semibold tracking-wide text-strong">{card.code}</p>
          <RowButton onClick={() => copy("code", card.code)}>{copied === "code" ? "Copied" : "Copy the code"}</RowButton>
        </div>
        <p className="text-sm leading-6 text-zinc-400">The code is the money. Give it only to the person it is for.</p>
        <div className="grid gap-2 sm:flex sm:flex-wrap">
          {whatsapp ? <a href={whatsapp} target="_blank" rel="noopener noreferrer" className={primaryButton}>Send it on WhatsApp</a> : null}
          {card.email ? <RowButton disabled={isSending} onClick={() => void email()}>{isSending ? "Sending…" : "Send it by email"}</RowButton> : null}
          <RowButton onClick={() => copy("link", link)}>{copied === "link" ? "Copied" : "Copy the link"}</RowButton>
        </div>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-zinc-400 hover:text-strong">See the message</summary>
          <p dir="auto" className="whitespace-pre-line break-words rounded-2xl border border-zinc-800 bg-zinc-900 px-4 py-3 text-sm leading-6 text-zinc-300">{text}</p>
          <p className="mt-2 text-sm leading-6 text-zinc-400">You can change it in WhatsApp. Nothing is sent until you press send there.</p>
        </details>
      </div>
    </Panel>
  );
}
