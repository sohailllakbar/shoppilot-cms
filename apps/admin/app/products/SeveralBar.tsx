import { X } from "lucide-react";
import { useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { ask } from "../components/AskWindow";
import { RowButton } from "../components/simpleForm";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { useMoney } from "../lib/useMoney";
import { deleteSeveralQuestion, movedPrice, withOwnPrices } from "./productData";
import type { Category, Product } from "./types";

type Change = { isActive: boolean } | { isFeatured: boolean } | { category: string } | { pricePercent: number };
type SeveralBarProps = { chosen: Product[]; categories: Category[]; onDone: () => void; onClear: () => void };

const control = "h-12 min-w-0 rounded-xl border border-zinc-700 bg-zinc-900 px-3 text-base text-white outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20";
const go = "min-h-12 shrink-0 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:opacity-50";

/** What can be done with the products that are ticked. It stays in reach at the bottom of the screen. */
export function SeveralBar({ chosen, categories, onDone, onClear }: SeveralBarProps) {
  const toast = useAdminToast();
  const { formatMoney } = useMoney();
  const [panel, setPanel] = useState<"" | "price" | "category">("");
  const [category, setCategory] = useState("");
  const [percent, setPercent] = useState("");
  const [isDown, setIsDown] = useState(false);
  const [isBusy, setIsBusy] = useState(false);

  const many = chosen.length === 1 ? "1 product" : `${chosen.length} products`;
  const ids = chosen.map(({ _id }) => _id);

  const send = async (method: "PATCH" | "DELETE", body: object, done: string) => {
    setIsBusy(true);
    try {
      await apiFetch("/api/products/several", { method, body: JSON.stringify({ ids, ...body }) });
      toast.success(done);
      onDone();
    } catch (cause) {
      toast.error(getApiErrorMessage(cause, "This did not work. Please try again."));
      setIsBusy(false);
    }
  };
  const change = (what: Change, done: string) => send("PATCH", { change: what }, done);

  const remove = async () => {
    if (await ask(deleteSeveralQuestion(chosen.map(({ name }) => name)))) await send("DELETE", {}, `${many} deleted.`);
  };

  const example = withOwnPrices(chosen[0]!);
  const amount = Number(percent);
  const isRight = Number.isInteger(amount) && amount >= 1 && amount <= (isDown ? 90 : 300);
  const by = isDown ? -amount : amount;

  return (
    <div role="region" aria-label="Chosen products" className="fixed inset-x-0 bottom-0 z-20 border-t border-zinc-700 bg-zinc-950/95 backdrop-blur lg:left-[304px]">
      <div className="mx-auto w-full max-w-[1280px] space-y-3 px-4 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
        {panel === "price" ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (isRight) void change({ pricePercent: by }, `The prices of ${many} are ${amount}% ${isDown ? "lower" : "higher"} now.`);
            }}
            className="space-y-2"
          >
            <div className="flex gap-2">
              <select aria-label="Up or down" value={isDown ? "down" : "up"} onChange={(event) => setIsDown(event.target.value === "down")} className={control}>
                <option value="up">Raise by</option>
                <option value="down">Lower by</option>
              </select>
              <span className="relative min-w-0 flex-1 sm:max-w-40">
                <input autoFocus aria-label="How many percent" inputMode="numeric" value={percent} placeholder="10" onChange={(event) => setPercent(event.target.value.replace(/\D/g, "").slice(0, 3))} className={`w-full pr-9 ${control}`} />
                <span aria-hidden="true" className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-zinc-400">%</span>
              </span>
              <button type="submit" disabled={!isRight || isBusy} className={go}>{isBusy ? "Saving…" : "Change"}</button>
            </div>
            <p role="status" className="text-sm leading-6 text-zinc-400">{isRight ? `${example.name}: ${formatMoney(example.price)} becomes ${formatMoney(movedPrice(example.price, by))}.` : "This changes the prices for good. For some days only, make a sale instead."}</p>
          </form>
        ) : null}
        {panel === "category" ? (
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (category) void change({ category }, `${many} moved to ${categories.find(({ _id }) => _id === category)?.name ?? "the category"}.`);
            }}
            className="flex gap-2"
          >
            <select autoFocus aria-label="Category" value={category} onChange={(event) => setCategory(event.target.value)} className={`flex-1 sm:max-w-sm ${control}`}>
              <option value="">Choose a category</option>
              {categories.map(({ _id, name }) => <option key={_id} value={_id}>{name}</option>)}
            </select>
            <button type="submit" disabled={!category || isBusy} className={go}>{isBusy ? "Saving…" : "Move"}</button>
          </form>
        ) : null}
        <div className="flex items-center gap-2">
          <button type="button" aria-label="Choose none" onClick={onClear} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-zinc-400 transition hover:bg-zinc-800 hover:text-white"><X aria-hidden="true" className="h-5 w-5" /></button>
          <p role="status" className="shrink-0 text-sm font-semibold text-white">{many}</p>
          <div className="flex min-w-0 flex-1 gap-2 overflow-x-auto [scrollbar-width:none] [&>*]:shrink-0">
            {chosen.some(({ isActive }) => !isActive) ? <RowButton disabled={isBusy} onClick={() => void change({ isActive: true }, `${many} can be seen in the store now.`)}>Show in store</RowButton> : null}
            {chosen.some(({ isActive }) => isActive) ? <RowButton disabled={isBusy} onClick={() => void change({ isActive: false }, `${many} hidden. Shoppers cannot see them.`)}>Hide</RowButton> : null}
            <RowButton disabled={isBusy} onClick={() => setPanel(panel === "price" ? "" : "price")}>Change prices</RowButton>
            <RowButton disabled={isBusy} onClick={() => setPanel(panel === "category" ? "" : "category")}>Move to category</RowButton>
            {chosen.every(({ isFeatured }) => isFeatured) ? <RowButton disabled={isBusy} onClick={() => void change({ isFeatured: false }, `${many} not featured any more.`)}>Not featured</RowButton> : <RowButton disabled={isBusy} onClick={() => void change({ isFeatured: true }, `${many} featured now.`)}>Make featured</RowButton>}
            <RowButton danger disabled={isBusy} onClick={() => void remove()}>Delete</RowButton>
          </div>
        </div>
      </div>
    </div>
  );
}
