import type { FinderAnswer, FinderFit, FinderQuestion } from "@shoppilot/shared";
import { X } from "lucide-react";
import { Input, RowButton, Select, Toggle } from "../../components/simpleForm";
import { fitKey } from "./finderForm";

type Choice = { fit: FinderFit; label: string };
const mostAnswers = 12;
const highestPrice = "highest-price";

/** One question with its answers, and what each answer stands for. */
export function QuestionFields({ question, choices, symbol, onChange }: { question: FinderQuestion; choices: Choice[]; symbol: string; onChange: (change: Partial<FinderQuestion>) => void }) {
  const setAnswer = (at: number, change: Partial<FinderAnswer>) => onChange({ answers: question.answers.map((answer, index) => (index === at ? { ...answer, ...change } : answer)) });
  return (
    <div className="space-y-4">
      <Input label="Question" value={question.text} placeholder="What are you looking for?" onChange={(text) => onChange({ text })} />
      <Toggle label="They can choose more than one answer" checked={question.isMany} onChange={(isMany) => onChange({ isMany })} />
      <details className="rounded-2xl border border-zinc-800" open={!question.text || undefined}>
        <summary className="cursor-pointer truncate px-4 py-3.5 text-sm font-semibold text-emerald-400">{question.answers.length} answers: {question.answers.map(({ label }) => label || "…").join(", ")}</summary>
        <ol className="divide-y divide-zinc-800 border-t border-zinc-800">
          {question.answers.map((answer, index) => (
            <li key={index} className="space-y-3 p-4">
              <div className="flex items-end gap-2">
                <div className="min-w-0 flex-1"><Input label={`Answer ${index + 1}`} value={answer.label} onChange={(label) => setAnswer(index, { label })} /></div>
                <button type="button" aria-label={`Remove answer ${index + 1}`} disabled={question.answers.length <= 2} onClick={() => onChange({ answers: question.answers.filter((_, at) => at !== index) })} className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-zinc-700 text-zinc-300 transition hover:bg-zinc-900 disabled:opacity-30"><X aria-hidden="true" className="h-4 w-4" /></button>
              </div>
              <Fits answer={answer} choices={choices} symbol={symbol} onChange={(fits) => setAnswer(index, { fits })} />
            </li>
          ))}
        </ol>
        <div className="border-t border-zinc-800 p-4">{question.answers.length < mostAnswers ? <RowButton onClick={() => onChange({ answers: [...question.answers, { label: "", fits: [] }] })}>Add another answer</RowButton> : <p className="text-sm text-zinc-400">This is the most that fits.</p>}</div>
      </details>
    </div>
  );
}

function Fits({ answer: { label, fits }, choices, symbol, onChange }: { answer: FinderAnswer; choices: Choice[]; symbol: string; onChange: (fits: FinderFit[]) => void }) {
  const names = new Map(choices.map((choice) => [fitKey(choice.fit), choice.label]));
  const chosen = new Set(fits.map(fitKey));
  const price = fits.find(({ by }) => by === "price");
  const add = (key: string) => {
    if (key === highestPrice) return onChange([...fits, { by: "price", value: "" }]);
    const found = choices.find(({ fit }) => fitKey(fit) === key);
    if (found) onChange([...fits, found.fit]);
  };
  const remove = (fit: FinderFit) => onChange(fits.filter((other) => other !== fit));

  return (
    <div className="space-y-2">
      {fits.some(({ by }) => by !== "price") ? (
        <ul className="flex flex-wrap gap-2">
          {fits.filter(({ by }) => by !== "price").map((fit) => {
            const name = names.get(fitKey(fit));
            return (
              <li key={fitKey(fit)} className={`flex min-h-11 items-center rounded-xl border pl-3 text-sm ${name ? "border-zinc-700 text-zinc-200" : "border-amber-500/50 text-amber-300"}`}>
                {name ?? `${fit.by === "category" ? "A category that is gone" : fit.value}: no product has this now`}
                <button type="button" aria-label={`Remove ${name ?? fit.value}`} onClick={() => remove(fit)} className="grid h-11 w-10 place-items-center text-zinc-400 hover:text-strong"><X aria-hidden="true" className="h-4 w-4" /></button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {price ? (
        <div className="flex items-end gap-2">
          <div className="min-w-0 flex-1"><Input numeric label={`Costs at most (${symbol})`} value={price.value} onChange={(value) => onChange(fits.map((fit) => (fit === price ? { ...fit, value: value.replace(/[^\d.]/g, "") } : fit)))} /></div>
          <button type="button" aria-label="Remove the price" onClick={() => remove(price)} className="mb-0.5 grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-zinc-700 text-zinc-300 transition hover:bg-zinc-900"><X aria-hidden="true" className="h-4 w-4" /></button>
        </div>
      ) : null}
      {fits.length < 10 ? (
        <Select
          label={fits.length ? "Something else that fits" : "Which products fit?"}
          hint={fits.length || !label ? undefined : "Nothing chosen: this answer counts like “I am not sure”."}
          value=""
          onChange={add}
          options={[["", "Choose"], ...(price ? [] : [[highestPrice, "A highest price"] as [string, string]]), ...choices.filter(({ fit }) => !chosen.has(fitKey(fit))).map((choice): [string, string] => [fitKey(choice.fit), choice.label])]}
        />
      ) : null}
    </div>
  );
}
