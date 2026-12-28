import { useState } from "react";
import { Area } from "../components/simpleForm";

type PasteListProps = { title: string; label: string; hint: string; button: string; /** Uses the list and says what it found. */ onRead: (text: string) => string };

/** A list from the courier: a file, or lines out of a message. */
export function PasteList({ title, label, hint, button, onRead }: PasteListProps) {
  const [text, setText] = useState("");
  const [answer, setAnswer] = useState("");
  const read = (next: string) => {
    setAnswer(onRead(next));
    setText("");
  };

  return (
    <details className="rounded-2xl border border-zinc-800 bg-zinc-950">
      <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-semibold text-zinc-200 hover:text-strong">{title}</summary>
      <div className="space-y-3 border-t border-zinc-800 p-4">
        <Area label={label} hint={hint} rows={4} value={text} onChange={setText} />
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={!text.trim()} onClick={() => read(text)} className="min-h-11 rounded-xl bg-emerald-500 px-5 text-sm font-semibold text-zinc-950 transition hover:bg-emerald-400 disabled:bg-zinc-800 disabled:text-zinc-400">{button}</button>
          <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-zinc-700 px-4 text-sm font-semibold text-zinc-200 transition focus-within:border-emerald-500 hover:border-zinc-500 hover:bg-zinc-900">
            Choose a file (CSV)
            <input
              type="file"
              accept=".csv,.txt,text/csv,text/plain"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void file.text().then(read);
              }}
            />
          </label>
        </div>
        <p role="status" className="text-sm font-semibold leading-6 text-emerald-300 empty:hidden">{answer}</p>
      </div>
    </details>
  );
}
