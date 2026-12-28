import Link from "next/link";
import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ChosenBar } from "../components/listParts";
import { getApiErrorMessage } from "../lib/api";
import { useMoney } from "../lib/useMoney";
import { askForMoney, saveStep } from "./saveStep";
import { nextStep, orderNumber } from "./steps";
import type { Order } from "./types";

/** A few at a time: quicker than one by one, and gentle on the store. */
const atOnce = 3;

/** The same next step for all orders that are ticked, and their packing slips. */
export function OrdersBar({ chosen, may, onDone, onClear }: { chosen: Order[]; may: { move: boolean; money: boolean }; onDone: () => void; onClear: () => void }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [saved, setSaved] = useState<number | null>(null);

  const steps = chosen.map(nextStep);
  const step = steps.every((each) => each?.to === steps[0]?.to) ? steps[0] : null;
  const isAllowed = step && (step.to === "paid" ? may.money : may.move);

  const takeAll = async () => {
    if (!step || (step.to === "paid" && !(await askForMoney(chosen, formatMoney)))) return;
    const waiting = [...chosen];
    const problems: string[] = [];
    let count = 0;
    setSaved(0);
    await Promise.all(Array.from({ length: atOnce }, async () => {
      for (let order = waiting.shift(); order; order = waiting.shift()) {
        try {
          await saveStep(order, step.to);
          setSaved((count += 1));
        } catch (cause) {
          problems.push(`${orderNumber(order)}: ${getApiErrorMessage(cause, "please try again")}`);
        }
      }
    }));
    if (count) toast.success(`${count} ${count === 1 ? "order" : "orders"}: ${step.done.toLowerCase()}.`);
    if (problems.length) toast.error(`Not saved: ${problems.slice(0, 3).join(". ")}${problems.length > 3 ? `, and ${problems.length - 3} more` : ""}`);
    onDone();
  };

  return (
    <ChosenBar text={chosen.length === 1 ? "1 order" : `${chosen.length} orders`} onClear={onClear}>
      {isAllowed ? <button type="button" disabled={saved !== null} onClick={() => void takeAll()} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60">{saved === null ? step.button : `${saved} of ${chosen.length}…`}</button> : null}
      <Link href={`/orders/print?ids=${chosen.map(({ _id }) => _id).join(",")}`} className="inline-flex min-h-11 items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition hover:border-zinc-500 hover:bg-zinc-900">Print packing slips</Link>
      {steps.some(Boolean) && !step ? <p className="self-center text-sm text-zinc-400">These orders have different next steps.</p> : null}
    </ChosenBar>
  );
}
