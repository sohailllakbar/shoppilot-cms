import { say } from "@shoppilot/shared";
import { useState } from "react";
import { primaryButton } from "../../components/listParts";
import { Area, Input, RowButton, Select, Toggle } from "../../components/simpleForm";
import { useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";
import { cardMoney } from "../../orders/steps";
import type { OrderDetailResponse } from "../../orders/types";
import { refundWays, returnState, returnStep } from "../returnText";
import type { ReturnRequest } from "../types";

type ReturnStepsProps = {
  request: ReturnRequest;
  mayAnswer: boolean;
  isBusy: boolean;
  onSend: (path: string, change: object, done: string) => Promise<boolean>;
};

/** Where the return is, and the one thing to do now. */
export function ReturnSteps({ request, mayAnswer, isBusy, onSend }: ReturnStepsProps) {
  const { formatMoney } = useMoney();
  const money = (amount: number) => formatMoney(amount, request.currency);
  const step = returnStep(request);
  const state = returnState(request);
  const asksMoney = request.refundStatus !== "not_required";
  const left = Math.max(0, Math.round((request.approvedRefundAmount - request.refundedAmount) * 100) / 100);

  const [isRefusing, setIsRefusing] = useState(false);
  const [why, setWhy] = useState("");
  const [amount, setAmount] = useState(String(step === "money" ? left : request.requestedRefundAmount));
  const [chosenWay, setWay] = useState("");
  // What was paid with a gift card can only go back as credit, so that is what the page offers first.
  const order = useData<OrderDetailResponse>(step === "money" && request.orderId ? `/api/orders/${request.orderId}` : null).data?.order;
  const byCard = order ? cardMoney(order) : 0;
  const way = chosenWay || request.refundMethod || (order && byCard && order.totalAmount - byCard < left ? "store_credit" : "original_payment_method");
  const isCredit = way === "store_credit";
  const sendsCode = request.customerEmail ? " We send them the code by email. " : " You find the code on its page. ";
  const [reference, setReference] = useState("");
  const [isGood, setIsGood] = useState(true);

  const typed = Number(amount);
  const most = step === "money" ? left : request.requestedRefundAmount;
  const problem = !amount || Number.isNaN(typed) || typed < 0 || (step === "money" && typed === 0) ? "Please type an amount." : typed > most ? `It cannot be more than ${money(most)}.` : "";
  const creditText =
    byCard && typed <= byCard
      ? `The money goes back on the gift card they paid with.${sendsCode}`
      : `They get a gift card, and can only spend it in your store.${byCard ? ` ${money(byCard)} go back on the card they paid with.` : ""}${sendsCode}`;
  const big = `${primaryButton} w-full disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto`;

  const accept = () => void onSend("/approve", { approvedRefundAmount: asksMoney ? typed : 0 }, "Accepted.");
  const arrived = () => void onSend("/mark-received", { itemCondition: isGood ? "unused" : "used", restockAllowed: isGood }, isGood ? "It is back, and on sale again." : "It is back.");
  // The API keeps one amount for the whole return, so what was given back before is part of it.
  const gaveBack = () => void onSend("/mark-refunded", { refundedAmount: Math.round((request.refundedAmount + typed) * 100) / 100, refundMethod: way, refundReference: isCredit ? "" : reference.trim() }, isCredit ? `${money(typed)} is on a gift card now.` : `${money(typed)} given back.`);

  const refuse = isRefusing ? (
    <div className="space-y-4">
      <Area label="Why not?" hint="The customer reads this." placeholder="It was worn, and we take back only new pieces." value={why} onChange={setWhy} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isBusy || !why.trim()} onClick={() => void onSend("/reject", { rejectionReason: why.trim() }, "You said no.")} className={big}>Say no</button>
        <RowButton disabled={isBusy} onClick={() => setIsRefusing(false)}>Go back</RowButton>
      </div>
    </div>
  ) : null;

  return (
    <section aria-label="What to do now" className="rounded-3xl border border-zinc-800 bg-zinc-950 p-4 sm:p-6">
      <h2 className={`text-xl font-semibold ${state.tone}`}>{state.text}</h2>
      {request.requestStatus === "rejected" && request.rejectionReason ? <p className="mt-2 whitespace-pre-wrap break-words text-base leading-7 text-zinc-300">“{request.rejectionReason}”</p> : null}

      {mayAnswer && step ? (
        <div className="mt-5 space-y-5">
          {isRefusing ? refuse : step === "answer" ? (
            <>
              {asksMoney ? <Input label="How much will you give back?" hint={`${money(request.requestedRefundAmount)} is what they paid for it.`} problem={problem} numeric value={amount} onChange={setAmount} /> : <p className="text-base leading-7 text-zinc-300">They want another one, so no money goes back.</p>}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={isBusy || (asksMoney && Boolean(problem))} onClick={accept} className={big}>Accept</button>
                <RowButton disabled={isBusy} onClick={() => setIsRefusing(true)}>Say no</RowButton>
                <RowButton disabled={isBusy} onClick={() => void onSend("/status", { requestStatus: "cancelled" }, "Closed.")}>The customer keeps it</RowButton>
              </div>
            </>
          ) : step === "arrive" ? (
            <>
              <p className="text-base leading-7 text-zinc-300">{asksMoney ? `You promised ${money(request.approvedRefundAmount)}.` : "You promised another one."} {say("When the parcel is here, look inside first.")}</p>
              <Toggle label="Good enough to sell again" checked={isGood} onChange={setIsGood} />
              <p className="text-sm leading-6 text-zinc-400">{isGood ? "It goes back into your stock by itself." : "Your stock does not change."}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={isBusy} onClick={arrived} className={big}>It is here</button>
                <RowButton disabled={isBusy} onClick={() => setIsRefusing(true)}>Say no after all</RowButton>
              </div>
            </>
          ) : step === "money" ? (
            <>
              <p className="text-base leading-7 text-zinc-300">{isCredit ? creditText : `Send it yourself, then write it down here. ${byCard ? `They paid ${money(byCard)} of this order with a gift card, and that part can only go back as credit. ` : ""}`}{request.refundedAmount > 0 ? `${money(request.refundedAmount)} is back already.` : ""}</p>
              <div className="grid gap-5 sm:grid-cols-2">
                <Input label="How much?" problem={problem} numeric value={amount} onChange={setAmount} />
                <Select label="How?" value={way} onChange={setWay} options={refundWays} />
              </div>
              {isCredit ? null : <Input label="Number of the transfer" hint="You can leave this empty." value={reference} onChange={setReference} />}
              <div className="flex flex-wrap gap-2">
                <button type="button" disabled={isBusy || Boolean(problem)} onClick={gaveBack} className={big}>{isCredit ? "Give them credit" : "I gave it back"}</button>
                {request.refundedAmount > 0 ? null : <RowButton disabled={isBusy} onClick={() => setIsRefusing(true)}>Say no after all</RowButton>}
              </div>
            </>
          ) : (
            <>
              <p className="text-base leading-7 text-zinc-300">{request.requestType === "exchange" ? "It is here. Send them the other one now." : "No money goes back for this one."}</p>
              <button type="button" disabled={isBusy} onClick={() => void onSend("/status", { requestStatus: "completed" }, "Finished.")} className={big}>{request.requestType === "exchange" ? "I sent the other one" : "Finished"}</button>
            </>
          )}
        </div>
      ) : null}
    </section>
  );
}
