import { formatDate, t } from "@shoppilot/shared";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { requestStorefrontApi } from "../lib/storefront";
import { useStoreType } from "../lib/storeKind";
import { Notice, SelectField, TextField } from "./TextField";

type ReturnItem = { name: string; quantity: number; selectedOptions?: Array<{ optionLabel: string; valueLabel: string }> };

export type OrderReturns = {
  canAsk: boolean;
  until: string | null;
  request: null | { number: string; type: string; status: string; rejectionReason: string };
};

const reasons = [
  ["size_issue", "The size does not fit"],
  ["damaged_product", "It arrived damaged"],
  ["wrong_product", "I received the wrong item"],
  ["product_not_as_described", "It looks different from the photos"],
  ["quality_issue", "I am not happy with the quality"],
  ["changed_mind", "I changed my mind"],
  ["other", "Something else"]
] as const;

const progress: Record<string, string> = {
  pending: "The store has received your request and will contact you.",
  under_review: "The store is looking at your request.",
  approved: "The store has accepted your request and will tell you how to send the item back.",
  rejected: "The store could not accept your request.",
  item_received: "The store has received your item.",
  refund_processing: "Your refund is on its way.",
  refunded: "Your money has been given back.",
  completed: "Your request is complete.",
  cancelled: "This request was cancelled.",
  closed: "This request is closed."
};

const formatDay = (value: string) => formatDate(value, { day: "numeric", month: "long" });

/** Where a shopper's request stands, and the form to ask for one while the shop still accepts it. */
export function ReturnRequest({ orderNumber, phone, items, returns, onSent }: { orderNumber: string; phone: string; items: ReturnItem[]; returns: OrderReturns; onSent: (returns: OrderReturns) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  // How many of each item go back, by its place in the order. One single item needs no choosing.
  const [chosen, setChosen] = useState<Record<number, number>>((): Record<number, number> => (items.length === 1 ? { 0: 1 } : {}));
  const [requestType, setRequestType] = useState<"" | "exchange" | "return">("");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [justSent, setJustSent] = useState(false);
  const statusRef = useRef<HTMLDivElement>(null);
  const { request } = returns;
  // Nobody sends back a cream because it is too small.
  const { size, hasSizeChart } = useStoreType();
  const shownReasons = size && hasSizeChart ? reasons : reasons.filter(([reason]) => reason !== "size_issue");

  // The long form is gone after sending, which would leave the shopper looking at the footer.
  useEffect(() => {
    if (justSent) statusRef.current?.scrollIntoView({ block: "center" });
  }, [justSent]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!Object.keys(chosen).length) return setError(t("Please choose the item you want to send back."));
    if (!requestType) return setError(t("Please choose an exchange or your money back."));
    setIsSending(true);
    setError("");
    try {
      const response = await requestStorefrontApi<{ requestNumber: string }>("/api/orders/track/return", {
        method: "POST",
        body: JSON.stringify({ orderNumber, phone, requestType, reason, details, items: Object.entries(chosen).map(([index, quantity]) => ({ index: Number(index), quantity })) })
      });
      setIsOpen(false);
      setJustSent(true);
      onSent({ canAsk: false, until: null, request: { number: response.data?.requestNumber ?? "", type: requestType, status: "pending", rejectionReason: "" } });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t("We could not send your request. Please try again."));
    } finally {
      setIsSending(false);
    }
  };

  const status = request ? (
    <div ref={statusRef} role="status" className="rounded-box bg-soft px-4 py-3 text-sm leading-6 text-slate-700">
      <p className="font-medium text-slate-950">{request.type === "exchange" ? t("Exchange") : t("Return")} {request.number}</p>
      <p>{t(progress[request.status] ?? "The store is working on your request.")}</p>
      {request.rejectionReason ? <p className="mt-1 break-words">{request.rejectionReason}</p> : null}
    </div>
  ) : null;

  if (!returns.canAsk) return status;

  if (!isOpen) {
    return (
      <div className="space-y-4">
        {status}
        <button type="button" onClick={() => setIsOpen(true)} className="btn btn-outline w-full">{t("Return or exchange an item")}</button>
        {returns.until ? <p className="text-center text-sm text-slate-600">{t("You can ask until {day}.", { day: formatDay(returns.until) })}</p> : null}
      </div>
    );
  }

  return (
    <form onSubmit={submit} aria-labelledby="return-title" className="space-y-5 border-t border-slate-200 pt-6">
      <h3 id="return-title" className="heading text-xl">{t("Return or exchange an item")}</h3>

      <fieldset>
        <legend className="mb-1 text-[15px] font-medium text-slate-950">{t("Which item?")}</legend>
        {items.map((item, index) => {
          const isChosen = index in chosen;
          return (
            <div key={index} className="flex items-center gap-3 border-b border-slate-200">
              <label className="flex min-h-12 min-w-0 flex-1 cursor-pointer items-center gap-3 py-2">
                <input
                  type="checkbox"
                  checked={isChosen}
                  onChange={() => setChosen(({ [index]: current, ...others }) => (current === undefined ? { ...others, [index]: 1 } : others))}
                  className="h-5 w-5 shrink-0 accent-brand-ink"
                />
                <span className="min-w-0 text-sm text-slate-950">
                  {item.name}
                  {item.selectedOptions?.length ? <span className="block text-slate-600">{item.selectedOptions.map((option) => t(option.valueLabel)).join(" · ")}</span> : null}
                </span>
              </label>
              {isChosen && item.quantity > 1 ? (
                <select aria-label={t("How many of {name}", { name: item.name })} value={chosen[index]} onChange={(event) => setChosen({ ...chosen, [index]: Number(event.target.value) })} className="min-h-11 rounded-control border border-slate-300 bg-white px-3 text-base sm:text-sm">
                  {Array.from({ length: item.quantity }, (_, count) => <option key={count} value={count + 1}>{t("{count} of {quantity}", { count: count + 1, quantity: item.quantity })}</option>)}
                </select>
              ) : null}
            </div>
          );
        })}
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[15px] font-medium text-slate-950">{t("What would you like?")}</legend>
        <div className="grid grid-cols-2 gap-3">
          {([["exchange", t("Exchange it")], ["return", t("Money back")]] as const).map(([value, label]) => (
            <label key={value} className={`flex min-h-12 cursor-pointer items-center justify-center rounded-control border px-3 text-center text-[15px] has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-slate-950 has-[:focus-visible]:ring-offset-2 ${requestType === value ? "border-brand-ink bg-brand text-on-brand" : "border-slate-300 text-slate-700 hover:border-slate-950"}`}>
              <input type="radio" name="request-type" value={value} checked={requestType === value} onChange={() => setRequestType(value)} className="sr-only" />
              {label}
            </label>
          ))}
        </div>
      </fieldset>

      <SelectField label={t("Why?")} value={reason} onChange={setReason} options={shownReasons} placeholder={t("Choose a reason")} required />
      <TextField label={requestType === "exchange" ? t("What would you like instead?") : t("Anything else? (optional)")} value={details} onChange={setDetails} rows={3} maxLength={1000} missing={t("Please tell us what you would like instead.")} required={requestType === "exchange"} />

      {error ? <Notice tone="bad">{error}</Notice> : null}
      <div className="space-y-2">
        <button disabled={isSending} className="btn btn-primary w-full">{isSending ? t("Sending…") : t("Send request")}</button>
        <button type="button" onClick={() => setIsOpen(false)} className="link-quiet w-full justify-center underline">{t("Not now")}</button>
      </div>
      <p className="text-sm leading-5 text-slate-600">{t("Please keep the item until the store replies.")}</p>
    </form>
  );
}
