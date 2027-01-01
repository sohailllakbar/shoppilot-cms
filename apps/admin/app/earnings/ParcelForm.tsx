import { say } from "@shoppilot/shared";
import { useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { Input } from "../components/simpleForm";
import { Panel } from "../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { refreshData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { readCost } from "./costText";
import { OldOrders } from "./OldOrders";
import type { ParcelCosts } from "./types";

const textOf = (amount: number | null) => (amount === null ? "" : String(amount));

/** What the courier takes. One number for all parcels is close enough; one order can have its own. */
export function ParcelForm({ costs, may }: { costs: ParcelCosts; may: boolean }) {
  const toast = useAdminToast();
  const { formatMoney, symbol } = useMoney();
  const [draft, setDraft] = useState<{ parcel: string; back: string } | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [hadOther, setHadOther] = useState(false);
  const form = draft ?? { parcel: textOf(costs.parcel), back: textOf(costs.back) };

  const send = async (forOldOrders: boolean) => {
    const { data } = await apiFetch<{ hadOther: boolean }>("/api/earnings/parcels", { method: "PUT", body: JSON.stringify({ parcel: readCost(form.parcel), back: readCost(form.back), forOldOrders }) });
    await refreshData("/api/earnings");
    return data?.hadOther ?? false;
  };
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setIsBusy(true);
    try {
      setHadOther(await send(false));
      setDraft(null);
      toast.success("Saved.");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be saved. Please try again."));
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <Panel title={say("Parcels")} hint={say("What your courier takes from you, not what your customers pay.")}>
      {may ? (
        <form id="parcel-costs" onSubmit={(event) => void save(event)} className="space-y-5 p-4 sm:p-5">
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <Input numeric label={say`One parcel (${symbol})`} placeholder="For example: 250" value={form.parcel} onChange={(parcel) => setDraft({ ...form, parcel })} hint="The usual price. An order can have its own on its page." />
            <Input numeric label={`The way back (${symbol})`} placeholder="For example: 150" value={form.back} onChange={(back) => setDraft({ ...form, back })} hint={say("When nobody takes a parcel. Leave it empty if it is free.")} />
          </div>
          <button type="submit" disabled={isBusy || !draft} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:cursor-not-allowed disabled:bg-zinc-800 disabled:text-zinc-500">{isBusy ? "Saving…" : "Save"}</button>
          {hadOther ? <OldOrders onCorrect={() => send(true)} onClose={() => setHadOther(false)} /> : null}
        </form>
      ) : <p className="p-5 text-sm leading-6 text-zinc-300">{costs.parcel === null ? say("Nobody has written down what a parcel costs.") : say`One parcel: ${formatMoney(costs.parcel)}.${costs.back === null ? "" : ` The way back: ${formatMoney(costs.back)}.`}`}</p>}
    </Panel>
  );
}
