import { useState } from "react";
import { Input, RowButton, Select } from "../../components/simpleForm";
import { useMoney } from "../../lib/useMoney";

type ChangeAmountProps = { left: number; isBusy: boolean; onSave: (amount: number, note: string) => Promise<boolean> };

/** More or less on a card, with the reason. It is written down with the name of whoever does it. */
export function ChangeAmount({ left, isBusy, onSave }: ChangeAmountProps) {
  const { formatMoney, symbol } = useMoney();
  const [way, setWay] = useState("more");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const typed = Number(amount) || 0;
  const problem = amount && !(typed > 0) ? "Please type an amount." : way === "less" && typed > left ? `There is only ${formatMoney(left)} on it.` : undefined;

  const save = async () => {
    if (await onSave(way === "more" ? typed : -typed, note.trim())) {
      setAmount("");
      setNote("");
    }
  };

  return (
    <details className="rounded-3xl border border-zinc-800 bg-zinc-950">
      <summary className="flex min-h-14 cursor-pointer items-center px-4 text-lg font-semibold text-strong sm:px-5">Change the amount</summary>
      <div className="space-y-5 px-4 pb-5 sm:px-5">
        <Select label="What do you want to do?" value={way} onChange={setWay} options={[["more", "Put more on it"], ["less", "Take something off"]]} />
        <Input label={`How much? (${symbol})`} numeric value={amount} onChange={setAmount} problem={problem} />
        <Input label="Why?" hint="Only you and your team read this." placeholder="Paid at the counter" value={note} onChange={(value) => setNote(value.slice(0, 200))} />
        <RowButton disabled={isBusy || !typed || Boolean(problem)} onClick={() => void save()}>{isBusy ? "Saving…" : way === "more" ? "Put it on" : "Take it off"}</RowButton>
      </div>
    </details>
  );
}
