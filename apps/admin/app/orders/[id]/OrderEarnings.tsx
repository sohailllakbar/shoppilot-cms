import { say } from "@shoppilot/shared";
import Link from "next/link";
import { useState } from "react";
import { useAdminToast } from "../../components/AdminToast";
import { Input, RowButton } from "../../components/simpleForm";
import { Panel } from "../../dashboard/Panel";
import { readCost, signedMoney } from "../../earnings/costText";
import type { OrderEarnings as Earned } from "../../earnings/types";
import { apiFetch, getApiErrorMessage } from "../../lib/api";
import { refreshData, useData } from "../../lib/useData";
import { useMoney } from "../../lib/useMoney";

const titles = { expected: "What this order will bring you", arrived: "What this order brings you", get cameBack() { return say("What this parcel has cost you"); } };

/** For the owner: the money of this order without its goods and its parcel. `version` changes with the order, so the numbers follow. */
export function OrderEarnings({ id, version, may }: { id: string; version: string; may: boolean }) {
  const toast = useAdminToast();
  const { formatMoney, symbol } = useMoney();
  const { data, error, mutate } = useData<Earned>(`/api/earnings/orders/${id}?as=${encodeURIComponent(version)}`);
  const [draft, setDraft] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  if (!data || error || data.state === "cancelled") return null;

  const save = async (parcel: number | null) => {
    setIsBusy(true);
    try {
      const { data: next } = await apiFetch<Earned>(`/api/earnings/orders/${id}`, { method: "PUT", body: JSON.stringify({ parcel }) });
      await mutate(next, { revalidate: false });
      void refreshData("/api/earnings?");
      setDraft(null);
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  const isUnknown = data.missing.length > 0;
  const rows: Array<[string, string]> = [
    ...(data.state === "cameBack" ? [] : [["The customer pays", formatMoney(data.sales)] as [string, string]]),
    ...(data.taxes ? [["Tax", `− ${formatMoney(data.taxes)}`] as [string, string]] : []),
    ...(data.presents ? [["Paid with a gift card you gave away", `− ${formatMoney(data.presents)}`] as [string, string]] : []),
    ...(data.goods || !isUnknown ? [[data.state === "cameBack" ? "Pieces that cannot be sold again" : "Goods", data.goods ? `− ${formatMoney(data.goods)}` : formatMoney(0)] as [string, string]] : [])
  ];

  return (
    <Panel title={titles[data.state]}>
      <dl className="space-y-3 p-4 text-sm sm:p-5">
        {rows.map(([name, amount]) => <div key={name} className="flex justify-between gap-4"><dt className="text-zinc-400">{name}</dt><dd className="font-semibold text-strong">{amount}</dd></div>)}
        {data.hasParcel ? (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-zinc-400">{say("Parcel")}{data.parcelPaid === null ? "" : " (this one)"}{may && draft === null ? <button type="button" aria-label={say("Change what this parcel has cost")} onClick={() => setDraft(data.isParcelMissing ? "" : String(data.parcel))} className="ml-1 inline-flex min-h-11 items-center px-2 font-semibold text-emerald-400 underline-offset-4 hover:underline">Change</button> : null}</dt>
            <dd className="font-semibold text-strong">{data.isParcelMissing ? <span className="font-normal text-amber-300">Not written down</span> : data.parcel ? `− ${formatMoney(data.parcel)}` : formatMoney(0)}</dd>
          </div>
        ) : null}
        {draft === null ? null : (
          <div className="space-y-3 rounded-2xl border border-zinc-800 p-3">
            <Input numeric label={say`What the courier took for this one (${symbol})`} value={draft} onChange={setDraft} hint="Everything together, also the way back." />
            <div className="flex flex-wrap gap-2">
              <RowButton disabled={isBusy} onClick={() => void save(readCost(draft))}>{isBusy ? "Saving…" : "Save"}</RowButton>
              {data.parcelPaid === null ? null : <RowButton disabled={isBusy} onClick={() => void save(null)}>The usual price</RowButton>}
              <RowButton disabled={isBusy} onClick={() => setDraft(null)}>Cancel</RowButton>
            </div>
          </div>
        )}
        <div className="flex justify-between gap-4 border-t border-zinc-800 pt-3 text-base"><dt className="font-semibold text-strong">{isUnknown ? "Left, without the goods" : "Left for you"}</dt><dd className={`font-semibold ${data.left < 0 ? "text-red-300" : "text-strong"}`}>{signedMoney(data.left, formatMoney)}</dd></div>
      </dl>
      {isUnknown && may ? <p className="border-t border-zinc-800 p-4 text-sm leading-6 text-amber-300 sm:px-5">Nobody has written down what {data.missing.length === 1 ? `“${data.missing[0]}” costs` : `${data.missing.length} of these products cost`} you. <Link href={`/earnings/costs?${new URLSearchParams(data.missing.length === 1 ? { search: data.missing[0]! } : { show: "missing" })}`} className="font-semibold underline underline-offset-4">Write it down</Link></p> : null}
    </Panel>
  );
}
