import { Check, Minus, Plus } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAdminToast } from "../components/AdminToast";
import { apiFetch, getApiErrorMessage } from "../lib/api";
import { readStock } from "./stockNumber";

type StockLineProps = {
  productId: string;
  /** Name of the product, for people who listen to the page. */
  productName: string;
  line: { variantId: string; label: string; stock: number };
  lowFrom: number;
  mayChange: boolean;
  /** In a list with its own column for this: on a computer the word above the number is enough. */
  isColumn?: boolean;
  /** Tells the page the new number, and how many customers wait for this. */
  onSaved: (stock: number, waiting: number) => void;
  onProblem: () => void;
};

const stepClass = "grid h-11 w-11 shrink-0 place-items-center text-zinc-300 transition hover:bg-zinc-800 hover:text-strong focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-emerald-400 disabled:text-zinc-500 disabled:hover:bg-transparent";

/** One size, one number. It saves by itself a moment after the last change. */
export function StockLine({ productId, productName, line, lowFrom, mayChange, isColumn = false, onSaved, onProblem }: StockLineProps) {
  const toast = useAdminToast();
  const [text, setText] = useState(String(line.stock));
  const [state, setState] = useState<"" | "saving" | "saved">("");
  const shown = useRef(text);
  const saved = useRef(line.stock);
  const isBusy = useRef(false);
  const timer = useRef(0);

  const write = (next: string) => {
    shown.current = next;
    setText(next);
  };

  const save = useCallback(async () => {
    window.clearTimeout(timer.current);
    if (isBusy.current) return;
    const from = saved.current;
    const to = readStock(shown.current, from);
    if (to === null || to === from) return write(String(from));
    write(String(to));
    isBusy.current = true;
    setState("saving");
    try {
      const { data } = await apiFetch<{ stock: number; waiting: number }>("/api/inventory/shelf", { method: "PATCH", body: JSON.stringify({ product: productId, variantId: line.variantId, from, to }) });
      saved.current = data?.stock ?? to;
      // An order may have come in between: then the shelf knows better. What was typed meanwhile stays.
      if (shown.current === String(to)) write(String(saved.current));
      setState("saved");
      onSaved(saved.current, data?.waiting ?? 0);
    } catch (cause) {
      write(String(from));
      setState("");
      toast.error(getApiErrorMessage(cause, "This number could not be saved. Please try again."));
      onProblem();
    } finally {
      isBusy.current = false;
      if (shown.current !== String(saved.current)) timer.current = window.setTimeout(() => void latest.current(), 400);
    }
  }, [line.variantId, onProblem, onSaved, productId, toast]);
  const latest = useRef(save);
  latest.current = save;

  // The list was read again, for example because somebody ordered.
  useEffect(() => {
    if (isBusy.current || shown.current !== String(saved.current)) return;
    saved.current = line.stock;
    write(String(line.stock));
  }, [line.stock]);

  // Leaving the page a second after the last tap must not lose it.
  useEffect(() => () => void latest.current(), []);

  useEffect(() => {
    if (state !== "saved") return;
    const hide = window.setTimeout(() => setState(""), 2000);
    return () => window.clearTimeout(hide);
  }, [state]);

  const step = (by: number) => {
    const now = readStock(shown.current, saved.current) ?? saved.current;
    write(String(Math.max(now + by, 0)));
    setState("");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void latest.current(), 700);
  };

  const count = readStock(text, saved.current) ?? line.stock;
  const name = `${productName}${line.label ? `, ${line.label}` : ""}`;
  const tone = count === 0 ? "border-red-500/60" : count <= lowFrom ? "border-amber-500/60" : "border-zinc-700";

  return (
    <div className={`flex min-h-11 items-center justify-between gap-3 ${isColumn ? "lg:flex-col-reverse lg:items-start lg:gap-1" : ""}`}>
      <span className="min-w-0">
        <span className={`block break-words ${isColumn ? "lg:sr-only" : ""} text-sm font-semibold leading-5 text-zinc-200`}>{line.label || "Pieces"}</span>
        <span role="status" className={`block text-xs leading-5 ${count === 0 ? "text-red-300" : count <= lowFrom ? "text-amber-300" : "text-zinc-500"}`}>
          {state === "saving" ? "Saving…" : state === "saved" ? <span className="inline-flex items-center gap-1 text-emerald-400"><Check aria-hidden="true" className="h-3.5 w-3.5" /> Saved</span> : count === 0 ? "Sold out" : count <= lowFrom ? "Running low" : ""}
        </span>
      </span>
      {mayChange ? (
        <span className={`flex shrink-0 overflow-hidden rounded-xl border bg-zinc-900 transition focus-within:border-emerald-500 ${tone}`}>
          <button type="button" aria-label={`One less: ${name}`} disabled={count === 0} onClick={() => step(-1)} className={stepClass}><Minus aria-hidden="true" className="h-4 w-4" /></button>
          <input
            aria-label={`Pieces of ${name}`}
            // The phone pad is the one with a + on it.
            inputMode="tel"
            autoComplete="off"
            value={text}
            onFocus={(event) => event.target.select()}
            onChange={(event) => write(event.target.value.replace(/[^\d+\-\s]/g, "").slice(0, 8))}
            onBlur={() => void save()}
            onKeyDown={(event) => {
              if (event.key === "Enter") void save();
              if (event.key === "Escape") write(String(saved.current));
            }}
            className="h-11 w-14 border-x border-zinc-800 bg-transparent text-center text-base font-semibold text-strong outline-none"
          />
          <button type="button" aria-label={`One more: ${name}`} onClick={() => step(1)} className={stepClass}><Plus aria-hidden="true" className="h-4 w-4" /></button>
        </span>
      ) : <span className="text-base font-semibold text-strong">{line.stock}</span>}
    </div>
  );
}
