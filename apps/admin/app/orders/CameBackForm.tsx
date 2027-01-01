import { say } from "@shoppilot/shared";
import { useState } from "react";
import { Toggle } from "../components/simpleForm";
import { apiFetch } from "../lib/api";
import { comeBackReason } from "./steps";
import type { ComeBackReason, Order, OrderDetailResponse } from "./types";

export type CameBack = { reason: ComeBackReason; isSellable: boolean };

export const saveCameBack = async (order: Order, back: CameBack) => {
  const { data } = await apiFetch<OrderDetailResponse>(`/api/orders/${order._id}/came-back`, { method: "PATCH", body: JSON.stringify(back) });
  if (!data?.order) throw new Error("The store sent an empty answer. Please look at the order again.");
  return data.order;
};

const reasons = Object.keys(comeBackReason) as ComeBackReason[];

/** Why parcels came back, and whether their pieces can be sold again. */
export function CameBackForm({ count = 1, isBusy, onSave, onCancel }: { count?: number; isBusy: boolean; onSave: (back: CameBack) => void; onCancel: () => void }) {
  const [reason, setReason] = useState<ComeBackReason>("refused");
  const [isSellable, setSellable] = useState(true);

  return (
    <div className="space-y-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4">
      <div role="radiogroup" aria-label="Why did it come back?" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
        {reasons.map((each) => <button key={each} type="button" role="radio" aria-checked={reason === each} onClick={() => setReason(each)} className={`min-h-11 rounded-xl border px-4 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300 ${reason === each ? "border-emerald-500 bg-emerald-500 text-zinc-950" : "border-zinc-700 text-zinc-200 hover:border-zinc-500"}`}>{comeBackReason[each]}</button>)}
      </div>
      <Toggle label="The pieces are fine and can be sold again" checked={isSellable} onChange={setSellable} />
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isBusy} onClick={() => onSave({ reason, isSellable })} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60">{isBusy ? "Saving…" : count === 1 ? "It came back" : say`${count} parcels came back`}</button>
        <button type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Cancel</button>
      </div>
    </div>
  );
}
