import { say } from "@shoppilot/shared";
import { useState, type FormEvent } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { Input, RowButton, Toggle } from "../components/simpleForm";
import { Panel } from "../dashboard/Panel";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { refreshData } from "../lib/useData";
import { useMoney } from "../lib/useMoney";
import { monthFrom, nameOf } from "./months";
import type { Expense } from "./types";

const examples = () => [say("Adverts"), "Rent", "Wages", "Boxes and bags", "Internet and phone", "Photos"];

/** Adverts, rent, wages: what the shop pays besides goods and parcels. */
export function OtherCosts({ month, expenses, may }: { month: string; expenses: Expense[]; may: boolean }) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [openId, setOpenId] = useState("");
  const total = expenses.reduce((sum, { amount }) => sum + amount, 0);

  const remove = async (expense: Expense) => {
    const isOlder = expense.isMonthly && expense.month < month;
    if (!(await ask(isOlder ? { title: `Stop “${expense.label}”?`, text: `It no longer counts from ${nameOf(month)} on. The months before keep it.`, yes: "Stop it" } : { title: `Delete “${expense.label}”?`, text: expense.isMonthly ? "It no longer counts in any month." : `It no longer counts in ${nameOf(month)}.`, yes: "Delete", danger: true }))) return;
    try {
      await apiFetch(`/api/earnings/expenses/${expense._id}?month=${month}`, { method: "DELETE" });
      await refreshData("/api/earnings");
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This could not be changed. Please try again."));
    }
  };

  return (
    <Panel title="Other costs" hint={total ? `${formatMoney(total)} in ${nameOf(month)}` : say("Adverts, rent, wages: everything besides goods and parcels.")}>
      {expenses.length ? (
        <ul className="divide-y divide-zinc-800">
          {expenses.map((expense) => (
            <li key={expense._id} className="p-4 sm:px-5">
              {openId === expense._id ? <CostForm key={expense._id} month={month} expense={expense} onDone={() => setOpenId("")} /> : (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="break-words font-semibold leading-6 text-strong">{expense.label}</p>
                    <p className="text-sm leading-6 text-zinc-400">{expense.isMonthly ? `Every month${expense.lastMonth ? `, until ${nameOf(expense.lastMonth)}` : ""}` : "Only this month"}</p>
                  </div>
                  <p className="font-semibold text-strong">{formatMoney(expense.amount)}</p>
                  {may ? <div className="flex w-full gap-2 sm:w-auto"><RowButton onClick={() => setOpenId(expense._id)}>Change</RowButton><RowButton danger onClick={() => void remove(expense)}>{expense.isMonthly && expense.month < month ? "Stop" : "Delete"}</RowButton></div> : null}
                </div>
              )}
            </li>
          ))}
        </ul>
      ) : null}
      {may ? (
        <div className={`p-4 sm:p-5 ${expenses.length ? "border-t border-zinc-800" : ""}`}>
          {openId === "new" ? <CostForm month={month} onDone={() => setOpenId("")} /> : <RowButton onClick={() => setOpenId("new")}>Add a cost</RowButton>}
        </div>
      ) : expenses.length ? null : <p className="p-5 text-sm leading-6 text-zinc-400">Nothing is written down for this month.</p>}
    </Panel>
  );
}

function CostForm({ month, expense, onDone }: { month: string; expense?: Expense; onDone: () => void }) {
  const { symbol } = useMoney();
  const [label, setLabel] = useState(expense?.label ?? "");
  const [amount, setAmount] = useState(expense ? String(expense.amount) : "");
  const [isMonthly, setIsMonthly] = useState(false);
  const [problem, setProblem] = useState("");
  const [isBusy, setIsBusy] = useState(false);
  const isOlder = Boolean(expense?.isMonthly && expense.month < month);

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (!label.trim() || !(Number(amount) > 0)) return setProblem(label.trim() ? "Please write the amount." : "Please write what it is for.");
    setIsBusy(true);
    setProblem("");
    try {
      const body = JSON.stringify({ label: label.trim(), amount: Number(amount), month, ...(expense ? {} : { isMonthly }) });
      await apiFetch(expense ? `/api/earnings/expenses/${expense._id}` : "/api/earnings/expenses", { method: expense ? "PATCH" : "POST", body });
      await refreshData("/api/earnings");
      onDone();
    } catch (cause) {
      setProblem(getApiErrorMessage(cause, "This could not be saved. Please try again."));
      setIsBusy(false);
    }
  };

  return (
    <form onSubmit={(event) => void save(event)} className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Input label="What is it for?" placeholder={say("For example: Adverts")} list={examples()} value={label} onChange={setLabel} />
        <Input numeric label={`How much? (${symbol})`} value={amount} onChange={setAmount} hint={isOlder ? `A new amount counts from ${nameOf(month)} on. ${nameOf(monthFrom(month, -1), true)} keeps the old one.` : undefined} />
      </div>
      {expense ? null : <Toggle label="I pay this every month" checked={isMonthly} onChange={setIsMonthly} />}
      {problem ? <p role="alert" className="text-sm font-semibold text-red-300">{problem}</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={isBusy} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-60">{isBusy ? "Saving…" : "Save"}</button>
        <RowButton disabled={isBusy} onClick={onDone}>Cancel</RowButton>
      </div>
    </form>
  );
}
